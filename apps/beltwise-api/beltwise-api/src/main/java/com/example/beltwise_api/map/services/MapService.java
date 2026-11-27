package com.example.beltwise_api.map.services;


import com.example.beltwise_api.accident.models.Accident;
import com.example.beltwise_api.analytics.builders.AnalyticsFilterSpecificationBuilder;
import com.example.beltwise_api.analytics.builders.AnalyticsGeographicScopeSpecificationBuilder;
import com.example.beltwise_api.map.dtos.MapPointResponseDTO;
import com.example.beltwise_api.analytics.dtos.dashboard.AnalyticFilterDTO;
import com.example.beltwise_api.map.repositories.MapRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MapService {

    private final AnalyticsFilterSpecificationBuilder analyticsFilterSpecificationBuilder;
    private final AnalyticsGeographicScopeSpecificationBuilder analyticsGeographicScopeSpecificationBuilder;
    private final MapRepository mapRepository;


    @Autowired
    public MapService(AnalyticsGeographicScopeSpecificationBuilder analyticsGeographicScopeSpecificationBuilder,
                      AnalyticsFilterSpecificationBuilder analyticsFilterSpecificationBuilder,
                      MapRepository mapRepository){

        this.analyticsFilterSpecificationBuilder = analyticsFilterSpecificationBuilder;
        this.analyticsGeographicScopeSpecificationBuilder = analyticsGeographicScopeSpecificationBuilder;
        this.mapRepository = mapRepository;

    }


    public List<MapPointResponseDTO> getMapAccidentPoints(AnalyticFilterDTO filter) {

        Specification<Accident> specification = this.analyticsFilterSpecificationBuilder.build(filter).and(this.analyticsGeographicScopeSpecificationBuilder.build(filter));


        return  this.mapRepository.getMapAccidentPoints(specification);
    }
}
