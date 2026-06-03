import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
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

    const { targetUid, newRole } = await request.json();
    if (!targetUid || !newRole) {
      return NextResponse.json({ error: 'Missing parameters targetUid or newRole' }, { status: 400 });
    }

    const allowedRoles = ['admin', 'user', 'guest'];
    if (!allowedRoles.includes(newRole)) {
      return NextResponse.json({ error: 'Invalid role specified' }, { status: 400 });
    }

    // Fetch target user
    const targetRef = adminDb.ref(`SpeechGenie/users/${targetUid}`);
    const targetSnapshot = await targetRef.get();
    if (!targetSnapshot.exists()) {
      return NextResponse.json({ error: 'Target user not found' }, { status: 404 });
    }

    const targetUser = targetSnapshot.val();

    // Check if target is admin (Admins cannot change other admins' permissions)
    if (targetUser.role === 'admin' && targetUid !== requestingUid) {
      return NextResponse.json({ error: 'Forbidden: Admins cannot change other admins\' permissions' }, { status: 403 });
    }

    // Perform role update
    await targetRef.update({ role: newRole });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Update Role API Error:", error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
