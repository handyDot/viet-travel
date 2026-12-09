import React, { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { TourSearchResultsView } from "../components/tour";
import { HotelSearchResultsView } from "../components/hotel";
import { FlightSearchResultsView } from "../components/transport";
import { ComboSearchResultsView } from "../components/combo";

export function TourSearchResultsPage({
  fallbackParams = {},
  onBackToHome,
  onBookTour,
}) {
  const [urlParams] = useSearchParams();
  const navigate = useNavigate();

  const searchParams = useMemo(
    () => ({
      tripType: "domestic",
      departure: urlParams.get("departure") || fallbackParams.departure || "Tất cả",
      destination:
        urlParams.get("destination") || fallbackParams.destination || "Tất cả",
      departDate:
        urlParams.has("departDate")
          ? urlParams.get("departDate") || ""
          : fallbackParams.departDate || "",
    }),
    [urlParams, fallbackParams],
  );

  const handleUpdateSearch = (nextParams) => {
    const q = new URLSearchParams();
    if (nextParams.departure) q.set("departure", nextParams.departure);
    if (nextParams.destination) q.set("destination", nextParams.destination);
    if (nextParams.departDate) q.set("departDate", nextParams.departDate);
    const qs = q.toString();
    navigate(qs ? `/tours/search?${qs}` : "/tours/search");
  };

  return (
    <TourSearchResultsView
      searchParams={searchParams}
      onBackToHome={onBackToHome}
      onBookTour={onBookTour}
      onUpdateSearch={handleUpdateSearch}
      onReopenSearch={() => navigate("/tours")}
    />
  );
}

export function HotelSearchResultsPage({
  fallbackParams = {},
  onBackToHome,
  onBookHotel,
}) {
  const [urlParams] = useSearchParams();
  const navigate = useNavigate();

  const searchParams = useMemo(
    () => ({
      destination:
        urlParams.get("destination") || fallbackParams.destination || "Vũng Tàu",
      checkIn: urlParams.get("checkIn") || fallbackParams.checkIn || "2026-11-14",
      checkOut:
        urlParams.get("checkOut") || fallbackParams.checkOut || "2026-11-15",
      nights: Number(urlParams.get("nights")) || fallbackParams.nights || 1,
      rooms: Number(urlParams.get("rooms")) || fallbackParams.rooms || 1,
      guests: {
        adults:
          Number(urlParams.get("adults")) || fallbackParams.guests?.adults || 2,
        children: urlParams.has("children")
          ? Number(urlParams.get("children")) || 0
          : fallbackParams.guests?.children || 0,
      },
    }),
    [urlParams, fallbackParams],
  );

  return (
    <HotelSearchResultsView
      key={urlParams.toString()}
      searchParams={searchParams}
      onBackToHome={onBackToHome}
      onBookHotel={onBookHotel}
      onReopenSearch={() => navigate("/hotels")}
    />
  );
}

export function FlightSearchResultsPage({
  fallbackParams = {},
  onBackToHome,
  onBookFlight,
}) {
  const [urlParams] = useSearchParams();
  const navigate = useNavigate();

  const defaultDepart = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
  const defaultReturn = new Date(Date.now() + 9 * 86400000).toISOString().split("T")[0];

  const searchParams = useMemo(
    () => ({
      tripType:
        urlParams.get("tripType") || fallbackParams.tripType || "roundtrip",
      origin:
        urlParams.get("origin") || fallbackParams.origin || "TP HCM (SGN)",
      destination:
        urlParams.get("destination") ||
        fallbackParams.destination ||
        "Hà Nội (HAN)",
      departDate:
        urlParams.get("departDate") || fallbackParams.departDate || defaultDepart,
      returnDate:
        urlParams.get("returnDate") || fallbackParams.returnDate || defaultReturn,
      passengers: {
        adults:
          Number(urlParams.get("adults")) ||
          fallbackParams.passengers?.adults ||
          2,
        children: urlParams.has("children")
          ? Number(urlParams.get("children")) || 0
          : fallbackParams.passengers?.children || 0,
        infants: urlParams.has("infants")
          ? Number(urlParams.get("infants")) || 0
          : fallbackParams.passengers?.infants || 0,
      },
    }),
    [urlParams, fallbackParams, defaultDepart, defaultReturn],
  );

  const handleUpdateSearch = (nextParams) => {
    const q = new URLSearchParams();
    if (nextParams.tripType) q.set("tripType", nextParams.tripType);
    if (nextParams.origin) q.set("origin", nextParams.origin);
    if (nextParams.destination) q.set("destination", nextParams.destination);
    if (nextParams.departDate) q.set("departDate", nextParams.departDate);
    if (nextParams.returnDate) q.set("returnDate", nextParams.returnDate);
    q.set("adults", String(nextParams.passengers?.adults ?? 2));
    q.set("children", String(nextParams.passengers?.children ?? 0));
    q.set("infants", String(nextParams.passengers?.infants ?? 0));
    navigate(`/flights/search?${q.toString()}`);
  };

  return (
    <FlightSearchResultsView
      key={urlParams.toString()}
      searchParams={searchParams}
      onBackToHome={onBackToHome}
      onBookFlight={onBookFlight}
      onUpdateSearch={handleUpdateSearch}
      onReopenSearch={() => navigate("/flights")}
    />
  );
}

export function ComboSearchResultsPage({
  fallbackParams = {},
  onBackToHome,
  onBookCombo,
}) {
  const [urlParams] = useSearchParams();
  const navigate = useNavigate();

  const searchParams = useMemo(
    () => ({
      comboType: urlParams.get("comboType") || fallbackParams.comboType || "all",
      departure: urlParams.get("departure") || fallbackParams.departure || "Tất cả",
      destination:
        urlParams.get("destination") || fallbackParams.destination || "Tất cả",
      departDate:
        urlParams.get("departDate") || fallbackParams.departDate || "2026-11-08",
      duration:
        urlParams.get("duration") || fallbackParams.duration || "3 ngày 2 đêm",
    }),
    [urlParams, fallbackParams],
  );

  return (
    <ComboSearchResultsView
      key={urlParams.toString()}
      searchParams={searchParams}
      onBackToHome={onBackToHome}
      onBookCombo={onBookCombo}
      onReopenSearch={() => navigate("/combos")}
    />
  );
}
