package com.makemytrip.makemytrip.controllers.dto;

import com.makemytrip.makemytrip.models.Cab;

public record PublicCabListing(
        String id,
        String destinationId,
        String providerName,
        String source,
        String destination,
        String vehicleType,
        String availableDate,
        String pickupTime,
        double price,
        Double baseFare,
        Double perKmRate,
        Double waitingChargePerHour,
        int availableSeats,
        boolean active,
        String category,
        Integer etaMinutes,
        Double distanceKm,
        Integer estimatedDurationMinutes
) {
    public static PublicCabListing from(Cab cab) {
        return new PublicCabListing(
                cab.getId(),
                cab.getDestinationId(),
                cab.getProviderName(),
                cab.getSource(),
                cab.getDestination(),
                cab.getVehicleType(),
                cab.getAvailableDate(),
                cab.getPickupTime(),
                cab.getPrice(),
                cab.getBaseFare(),
                cab.getPerKmRate(),
                cab.getWaitingChargePerHour(),
                cab.getAvailableSeats(),
                cab.isActive(),
                cab.getCategory(),
                cab.getEtaMinutes(),
                cab.getDistanceKm(),
                cab.getEstimatedDurationMinutes()
        );
    }
}
