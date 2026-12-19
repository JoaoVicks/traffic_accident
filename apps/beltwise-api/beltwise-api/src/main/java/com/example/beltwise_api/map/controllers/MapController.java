package com.example.beltwise_api.map.controllers;


import com.example.beltwise_api.map.dtos.MapGeographicBoundaryResponseDTO;
import com.example.beltwise_api.map.dtos.MapPointResponseDTO;
import com.example.beltwise_api.analytics.dtos.dashboard.AnalyticFilterDTO;
import com.example.beltwise_api.map.services.MapService;
import jakarta.persistence.criteria.Expression;
import jakarta.validation.Valid;
import jakarta.websocket.server.PathParam;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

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

    @GetMapping(path = "/geographic/states/{stateId}")
    public MapGeographicBoundaryResponseDTO getGeographicStateBoundary(@PathVariable("stateId") UUID stateId){
      return  this.mapService.getGeographicStateBoundary(stateId);

    }

    @GetMapping(path = "/geographic/cities/{cityId}")
    public MapGeographicBoundaryResponseDTO getGeographicCityBoundary(@PathVariable("cityId") UUID cityId){
      return  this.mapService.getGeographicCityBoundary(cityId);

    }
}
