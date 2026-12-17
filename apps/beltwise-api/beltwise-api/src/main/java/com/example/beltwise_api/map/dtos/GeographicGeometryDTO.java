package com.example.beltwise_api.map.dtos;

import tools.jackson.databind.JsonNode;

public record GeographicGeometryDTO(
        String type,
        JsonNode coordinates
) {
}
