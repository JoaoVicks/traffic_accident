package com.example.beltwise_api.map.dtos;

public record GeographicBoundaryFeatureDTO(
        String type,
        GeographicGeometryDTO geometry,
        GeographicBoundaryPropertiesDTO properties
) {
}
