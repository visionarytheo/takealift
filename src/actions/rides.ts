'use server';

import { auth } from '@/auth';
import { sql } from '@/lib/db';
import { revalidatePath } from 'next/cache';

export async function requestRide(_prevState: unknown, formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'You must be signed in to request a ride.' };
  }

  const pickup = String(formData.get('pickup') || '').trim();
  const dropoff = String(formData.get('dropoff') || '').trim();
  const pickupLat = formData.get('pickup_lat') ? Number(formData.get('pickup_lat')) : null;
  const pickupLng = formData.get('pickup_lng') ? Number(formData.get('pickup_lng')) : null;
  const dropoffLat = formData.get('dropoff_lat') ? Number(formData.get('dropoff_lat')) : null;
  const dropoffLng = formData.get('dropoff_lng') ? Number(formData.get('dropoff_lng')) : null;

  const riderPhone = String(formData.get('rider_phone') || '').trim();
  const seats = Math.min(4, Math.max(1, Number(formData.get('seats') || 1)));
  const rawDeparture = String(formData.get('departure_time') || '').trim();
  const departureTime = rawDeparture ? new Date(rawDeparture).toISOString() : new Date().toISOString();
  const fare = Number(formData.get('fare') || 0);

  if (!pickup || !dropoff) {
    return { error: 'Please select both pickup and dropoff addresses.' };
  }

  if (!riderPhone) {
    return { error: 'Please enter your cell phone number.' };
  }

  if (!fare || fare <= 0) {
    return { error: 'Invalid fare amount.' };
  }

  await sql`
    INSERT INTO rides (
      rider_id,
      rider_phone,
      pickup_address,
      dropoff_address,
      pickup_lat,
      pickup_lng,
      dropoff_lat,
      dropoff_lng,
      seats,
      departure_time,
      fare,
      status
    )
    VALUES (
      ${session.user.id},
      ${riderPhone},
      ${pickup},
      ${dropoff},
      ${pickupLat},
      ${pickupLng},
      ${dropoffLat},
      ${dropoffLng},
      ${seats},
      ${departureTime},
      ${fare.toFixed(2)},
      'requested'
    )
  `;

  revalidatePath('/');
  return { success: true };
}

export async function updateRideStatus(
  rideId: string,
  status: 'accepted' | 'in_progress' | 'completed' | 'cancelled'
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Unauthorized' };
  }

  const role = (session.user as { role?: 'rider' | 'driver' }).role;

  if (status === 'cancelled') {
    await sql`
      UPDATE rides
      SET status = 'cancelled'
      WHERE id = ${rideId}
        AND (rider_id = ${session.user.id} OR driver_id = ${session.user.id} OR ${role === 'driver'})
    `;
  } else if (status === 'accepted') {
    await sql`
      UPDATE rides
      SET status = 'accepted', driver_id = ${session.user.id}
      WHERE id = ${rideId}
    `;
  } else {
    await sql`
      UPDATE rides
      SET status = ${status}
      WHERE id = ${rideId}
        AND driver_id = ${session.user.id}
    `;
  }

  revalidatePath('/');
  return { success: true };
}