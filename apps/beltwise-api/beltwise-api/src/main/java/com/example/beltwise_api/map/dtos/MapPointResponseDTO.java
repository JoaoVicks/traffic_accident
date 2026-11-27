package com.example.beltwise_api.map.dtos;

import com.example.beltwise_api.map.enums.MapPointEnum;

import java.util.UUID;

public record MapPointResponseDTO(
        UUID id,
        Double latitude,
        Double longitude,
        String accidentClassification
) {




}
