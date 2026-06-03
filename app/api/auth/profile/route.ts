import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import { verifyUser } from '@/lib/auth-helper';

async function ensureDefaultAdmin() {
  try {
    const adminEmail = 'liam@speechgenie.local';
    try {
      const authUser = await adminAuth.getUserByEmail(adminEmail);
      // Already exists in Auth, verify in Database
      const userRef = adminDb.ref(`SpeechGenie/users/${authUser.uid}`);
      const dbSnap = await userRef.get();
      if (!dbSnap.exists()) {
        await userRef.set({
          uid: authUser.uid,
          email: adminEmail,
          displayName: 'liam',
          role: 'admin',
          createdAt: Date.now(),
          lastActive: Date.now()
        });
      } else if (dbSnap.val().role !== 'admin') {
        // Ensure its role remains admin
        await userRef.update({ role: 'admin' });
      }
    } catch (authError: any) {
      if (authError.code === 'auth/user-not-found') {
        // Create in Auth
        const userRecord = await adminAuth.createUser({
          email: adminEmail,
          password: '389363',
          displayName: 'liam'
        });
        // Create in RTDB
        await adminDb.ref(`SpeechGenie/users/${userRecord.uid}`).set({
          uid: userRecord.uid,
          email: adminEmail,
          displayName: 'liam',
          role: 'admin',
          createdAt: Date.now(),
          lastActive: Date.now()
        });
        console.log("Successfully bootstrapped default admin 'liam'.");
      }
    }
  } catch (error) {
    console.error("ensureDefaultAdmin error:", error);
  }
}

export async function GET(request: Request) {
  try {
    await ensureDefaultAdmin();
    const decodedToken = await verifyUser(request);
    const uid = decodedToken.uid;
    const email = decodedToken.email || '';
    const name = decodedToken.name || email.split('@')[0] || 'User';

    const userRef = adminDb.ref(`SpeechGenie/users/${uid}`);
    const snapshot = await userRef.get();

    if (snapshot.exists()) {
      // Update last active timestamp
      await userRef.update({ lastActive: Date.now() });
      const updatedSnapshot = await userRef.get();
      return NextResponse.json(updatedSnapshot.val());
    }

    // Check if this is the very first user to bootstrap admin role
    const allUsersRef = adminDb.ref('SpeechGenie/users');
    const allUsersSnapshot = await allUsersRef.get();
    
    // Assign 'admin' if no users exist, otherwise default to 'guest'
    const role = !allUsersSnapshot.exists() ? 'admin' : 'guest';

    const newUser = {
      uid,
      email,
      displayName: name,
      role,
      createdAt: Date.now(),
      lastActive: Date.now()
    };

    await userRef.set(newUser);
    return NextResponse.json(newUser);
  } catch (error: any) {
    console.error("Profile API Error:", error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 401 });
  }
}
