import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';

export async function GET() {
  try {
    const adminEmail = 'liam@speechgenie.local';
    try {
      const authUser = await adminAuth.getUserByEmail(adminEmail);
      // Verify database entry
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
        await userRef.update({ role: 'admin' });
      }
    } catch (authError: any) {
      if (authError.code === 'auth/user-not-found') {
        // Create default user in Auth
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
    return NextResponse.json({ success: true, message: 'SpeechGenie system ready' });
  } catch (error: any) {
    console.error("Init API Error:", error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
