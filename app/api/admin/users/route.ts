import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyUser } from '@/lib/auth-helper';

export async function GET(request: Request) {
  try {
    const decodedToken = await verifyUser(request);
    const requestingUid = decodedToken.uid;

    // Verify requester is admin
    const requesterSnapshot = await adminDb.ref(`SpeechGenie/users/${requestingUid}`).get();
    if (!requesterSnapshot.exists() || requesterSnapshot.val().role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const allUsersSnapshot = await adminDb.ref('SpeechGenie/users').get();
    if (!allUsersSnapshot.exists()) {
      return NextResponse.json([]);
    }

    const usersData = allUsersSnapshot.val();
    const usersList = Object.values(usersData);
    return NextResponse.json(usersList);
  } catch (error: any) {
    console.error("Admin List Users API Error:", error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 401 });
  }
}
