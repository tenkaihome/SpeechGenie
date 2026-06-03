import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import { verifyUser } from '@/lib/auth-helper';

export async function POST(request: Request) {
  try {
    const decodedToken = await verifyUser(request);
    const requestingUid = decodedToken.uid;

    // Verify requester is admin
    const requesterSnapshot = await adminDb.ref(`SpeechGenie/users/${requestingUid}`).get();
    if (!requesterSnapshot.exists() || requesterSnapshot.val().role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { targetUid } = await request.json();
    if (!targetUid) {
      return NextResponse.json({ error: 'Missing parameter targetUid' }, { status: 400 });
    }

    // Fetch target user
    const targetRef = adminDb.ref(`SpeechGenie/users/${targetUid}`);
    const targetSnapshot = await targetRef.get();
    if (!targetSnapshot.exists()) {
      return NextResponse.json({ error: 'Target user not found' }, { status: 404 });
    }

    const targetUser = targetSnapshot.val();

    // Check if target is admin (Admins cannot delete other admin accounts)
    if (targetUser.role === 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admins cannot delete other admin accounts' }, { status: 403 });
    }

    // Delete from Database
    await targetRef.remove();

    // Delete from Firebase Auth
    try {
      await adminAuth.deleteUser(targetUid);
    } catch (authError: any) {
      console.warn(`User ${targetUid} deleted from DB, but failed to delete from Auth:`, authError.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete User API Error:", error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
