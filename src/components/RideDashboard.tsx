'use client';

import { useActionState, useEffect, useOptimistic, useState, useTransition } from 'react';
import { requestRide, updateRideStatus } from '@/actions/rides';
import { calculateDatabaseFare } from '@/actions/fares';
import AddressAutocomplete, { type PlaceResult } from './AddressAutocomplete';
import { Car, Navigation, CheckCircle2, Users, Phone, MessageCircle } from 'lucide-react';
import { DriverNavLinks } from './NavLinks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

type Ride = {
  id: string;
  rider_phone: string | null;
  pickup_address: string;
  dropoff_address: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  seats: number;
  departure_time: string;
  fare: string;
  status: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  driver_id: string | null;
};

type TransitionStatus = Exclude<Ride['status'], 'requested'>;

function toWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `27${digits.slice(1)}`;
  }
  return digits;
}

export default function RideDashboard({
  initialRides,
  role,
}: {
  initialRides: Ride[];
  role: 'rider' | 'driver';
}) {
  const [rides, setRides] = useState<Ride[]>(initialRides);
  const [state, formAction, isPending] = useActionState(requestRide, null);
  const [, startTransition] = useTransition();

  const [pickup, setPickup] = useState<PlaceResult | null>(null);
  const [dropoff, setDropoff] = useState<PlaceResult | null>(null);
  const [seats, setSeats] = useState(1);
  const [fare, setFare] = useState('');
  const [routeLabel, setRouteLabel] = useState<string | null>(null);
  const [calculatingFare, setCalculatingFare] = useState(false);

  const [optimisticRides, setOptimisticRides] = useOptimistic(
    rides,
    (currentRides, { id, status }: { id: string; status: TransitionStatus }) =>
      currentRides.map((r) => (r.id === id ? { ...r, status } : r))
  );

  useEffect(() => {
    if (!pickup || !dropoff) return;
    let cancelled = false;
    setCalculatingFare(true);

    calculateDatabaseFare({
      pickupLabel: pickup.label,
      pickupLat: pickup.lat,
      pickupLng: pickup.lng,
      dropoffLabel: dropoff.label,
      dropoffLat: dropoff.lat,
      dropoffLng: dropoff.lng,
      seats,
    })
      .then((res) => {
        if (cancelled) return;
        setRouteLabel(`${res.routeLabel} (R${res.pricePerSeat}/seat)`);
        setFare(res.fare);
      })
      .catch((err) => {
        console.error('calculateDatabaseFare failed:', err);
        if (cancelled) return;
        setRouteLabel('Estimated Rate');
        setFare((25 * seats).toFixed(2));
      })
      .finally(() => {
        if (!cancelled) setCalculatingFare(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pickup, dropoff, seats]);

  useEffect(() => {
    const eventSource = new EventSource('/api/rides/stream');
    eventSource.onmessage = (event) => {
      setRides(JSON.parse(event.data));
    };
    return () => eventSource.close();
  }, []);

  const handleStatusChange = (id: string, status: TransitionStatus) => {
    startTransition(async () => {
      setOptimisticRides({ id, status });
      await updateRideStatus(id, status);
    });
  };

  const activeRiderTrip = optimisticRides[0];
  const bookedSeats = optimisticRides
    .filter((r) => r.status === 'accepted' || r.status === 'in_progress')
    .reduce((sum, r) => sum + (r.seats || 1), 0);

  return (
    <div className="max-w-md mx-auto p-4 space-y-6">
      {/* RIDER VIEW */}
      {role === 'rider' && !activeRiderTrip && (
        <Card className="rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Navigation className="w-5 h-5" /> Request a Ride
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              <div className="space-y-3">
                <AddressAutocomplete
                  name="pickup"
                  value={pickup?.label}
                  placeholder="Pickup address or tap Share Location"
                  iconColor=""
                  allowCurrentLocation
                  onSelect={setPickup}
                />
                <input type="hidden" name="pickup_lat" value={pickup?.lat ?? ''} />
                <input type="hidden" name="pickup_lng" value={pickup?.lng ?? ''} />

                <AddressAutocomplete
                  name="dropoff"
                  value={dropoff?.label}
                  placeholder="Where to?"
                  iconColor=""
                  onSelect={setDropoff}
                />
                <input type="hidden" name="dropoff_lat" value={dropoff?.lat ?? ''} />
                <input type="hidden" name="dropoff_lng" value={dropoff?.lng ?? ''} />

                {/* Contact Cell Number */}
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3 opacity-50" />
                  <Input
                    name="rider_phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="Cell phone number (e.g. 072 123 4567)"
                    required
                    className="pl-9 rounded-xl"
                  />
                </div>

                {/* Full-Width Stacked Rows */}
                <div className="space-y-2">
                  <div className="border rounded-xl px-3 py-2">
                    <Label htmlFor="seats" className="text-[11px] opacity-70">
                      Seats Needed
                    </Label>
                    <select
                      id="seats"
                      name="seats"
                      value={seats}
                      onChange={(e) => setSeats(Number(e.target.value))}
                      className="w-full text-sm font-semibold bg-transparent focus:outline-none mt-0.5"
                    >
                      <option value={1}>1 Seat</option>
                      <option value={2}>2 Seats</option>
                      <option value={3}>3 Seats</option>
                      <option value={4}>4 Seats (Full Car)</option>
                    </select>
                  </div>

                  <div className="border rounded-xl px-3 py-2">
                    <Label htmlFor="departure_time" className="text-[11px] opacity-70">
                      Departure Date & Time
                    </Label>
                    <input
                      id="departure_time"
                      name="departure_time"
                      type="datetime-local"
                      className="w-full max-w-full text-sm font-medium bg-transparent focus:outline-none mt-0.5"
                    />
                  </div>
                </div>

                {/* Fare Summary */}
                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm">
                  <span className="text-xs font-medium opacity-75">
                    {calculatingFare ? 'Checking route fare...' : routeLabel || 'Total Fare (ZAR)'}
                  </span>
                  <div className="flex items-center gap-1 font-bold">
                    <span>R</span>
                    <input
                      name="fare"
                      type="number"
                      step="0.01"
                      value={fare}
                      onChange={(e) => setFare(e.target.value)}
                      placeholder="0.00"
                      required
                      className="w-20 text-right bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {state?.error && <p className="text-xs font-medium">{state.error}</p>}

              <Button
                type="submit"
                disabled={isPending || calculatingFare}
                className="w-full rounded-xl"
              >
                {isPending
                  ? 'Requesting...'
                  : `Confirm Ride (${seats} ${seats === 1 ? 'Seat' : 'Seats'})`}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ACTIVE RIDER TRIP CARD */}
      {role === 'rider' && activeRiderTrip && (
        <Card className="rounded-2xl">
          <CardContent className="p-5 space-y-4">
            <div className="flex justify-between items-center">
              <Badge variant="secondary" className="uppercase tracking-wider">
                {activeRiderTrip.status.replace('_', ' ')} • {activeRiderTrip.seats || 1}{' '}
                {(activeRiderTrip.seats || 1) === 1 ? 'Seat' : 'Seats'}
              </Badge>
              <span className="font-bold text-lg">R {activeRiderTrip.fare}</span>
            </div>

            <div className="text-sm space-y-1">
              <p>
                <span className="opacity-70">From: </span>
                <span className="font-medium">{activeRiderTrip.pickup_address}</span>
              </p>
              <p>
                <span className="opacity-70">To: </span>
                <span className="font-medium">{activeRiderTrip.dropoff_address}</span>
              </p>
              {activeRiderTrip.rider_phone && (
                <p>
                  <span className="opacity-70">Contact: </span>
                  <span className="font-medium">{activeRiderTrip.rider_phone}</span>
                </p>
              )}
            </div>

            {activeRiderTrip.status === 'requested' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleStatusChange(activeRiderTrip.id, 'cancelled')}
                className="w-full rounded-xl"
              >
                Cancel Request
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* DRIVER VIEW */}
      {role === 'driver' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Car className="w-5 h-5" /> Available & Active Trips
            </h2>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> {bookedSeats} / 4 Seats
            </Badge>
          </div>

          {optimisticRides.length === 0 && (
            <Card className="rounded-2xl">
              <CardContent className="p-6 text-center text-sm opacity-70">
                No ride requests right now. Waiting for passengers...
              </CardContent>
            </Card>
          )}

          {optimisticRides.map((ride) => (
            <Card key={ride.id} className="rounded-2xl">
              <CardContent className="p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-xs uppercase opacity-60">
                      {ride.status.replace('_', ' ')} • {ride.seats || 1}{' '}
                      {(ride.seats || 1) === 1 ? 'Seat' : 'Seats'}
                    </p>
                    <p className="font-medium text-sm mt-1">{ride.pickup_address}</p>
                    <p className="text-sm opacity-80">→ {ride.dropoff_address}</p>
                  </div>
                  <span className="font-bold text-base shrink-0">R {ride.fare}</span>
                </div>

                {ride.rider_phone && ride.status !== 'requested' && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl border text-xs">
                    <span className="font-medium">{ride.rider_phone}</span>
                    <div className="flex gap-2">
                      <Button  size="sm" className="h-7 px-2.5 text-xs rounded-lg">
                        <a href={`tel:${ride.rider_phone}`}>
                          <Phone className="w-3 h-3 mr-1" /> Call
                        </a>
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2.5 text-xs rounded-lg"
                      >
                        <a
                          href={`https://wa.me/${toWhatsAppNumber(ride.rider_phone)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" /> WhatsApp
                        </a>
                      </Button>
                    </div>
                  </div>
                )}

                {ride.status === 'accepted' && (
                  <DriverNavLinks
                    lat={ride.pickup_lat}
                    lng={ride.pickup_lng}
                    address={ride.pickup_address}
                    label="Navigate to Pickup"
                  />
                )}

                {ride.status === 'in_progress' && (
                  <DriverNavLinks
                    lat={ride.dropoff_lat}
                    lng={ride.dropoff_lng}
                    address={ride.dropoff_address}
                    label="Navigate to Dropoff"
                  />
                )}

                <div className="flex gap-2 pt-1">
                  {ride.status === 'requested' && (
                    <Button
                      onClick={() => handleStatusChange(ride.id, 'accepted')}
                      disabled={bookedSeats + (ride.seats || 1) > 4}
                      className="flex-1 rounded-xl"
                    >
                      {bookedSeats + (ride.seats || 1) > 4
                        ? 'Not Enough Seats'
                        : `Accept (${ride.seats || 1} ${(ride.seats || 1) === 1 ? 'Seat' : 'Seats'})`}
                    </Button>
                  )}

                  {ride.status === 'accepted' && (
                    <Button
                      variant="secondary"
                      onClick={() => handleStatusChange(ride.id, 'in_progress')}
                      className="flex-1 rounded-xl"
                    >
                      Start Trip
                    </Button>
                  )}

                  {ride.status === 'in_progress' && (
                    <Button
                      onClick={() => handleStatusChange(ride.id, 'completed')}
                      className="flex-1 rounded-xl flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Complete & Collect R{ride.fare}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}