package com.example.beltwise_api.map.dtos;

import java.util.UUID;

public record GeographicBoundaryPropertiesDTO(
       UUID id,
        String name,
        String level
) {
}
