package com.example.beltwise_api.map.controllers;


import com.example.beltwise_api.map.dtos.MapPointResponseDTO;
import com.example.beltwise_api.analytics.dtos.dashboard.AnalyticFilterDTO;
import com.example.beltwise_api.map.services.MapService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/map")
public class MapController {

    private final MapService mapService;

    @Autowired
    public MapController(MapService mapService){
        this.mapService =  mapService;
    }

    @GetMapping(path = "/accident/points")
    public List<MapPointResponseDTO> getMapPoints(@Valid @ModelAttribute AnalyticFilterDTO filter){
        return this.mapService.getMapAccidentPoints(filter);
    }
}
