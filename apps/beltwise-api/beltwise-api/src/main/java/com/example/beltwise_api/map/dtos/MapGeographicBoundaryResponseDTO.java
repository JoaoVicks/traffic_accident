package com.example.beltwise_api.map.dtos;

public record MapGeographicBoundaryResponseDTO(
        GeographicBoundaryFeatureDTO feature,
        GeographicBoundsDTO bounds
) {
}
