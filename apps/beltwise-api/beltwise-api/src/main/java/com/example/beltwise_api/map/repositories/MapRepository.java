package com.example.beltwise_api.map.repositories;


import com.example.beltwise_api.accident.models.Accident;
import com.example.beltwise_api.city.models.City;
import com.example.beltwise_api.map.dtos.*;
import com.example.beltwise_api.state.models.State;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.UUID;

@Repository
public class MapRepository {


    private final EntityManager entityManager;
    private final CriteriaBuilder criteriaBuilder;
    private final ObjectMapper objectMapper;

    public MapRepository(EntityManager entityManager,ObjectMapper objectMapper){

        this.entityManager = entityManager;
        this.criteriaBuilder = this.entityManager.getCriteriaBuilder();
        this.objectMapper = objectMapper;

    }


    public List<MapPointResponseDTO> getMapAccidentPoints(Specification<Accident> specification){

        // what the request must return
        CriteriaQuery<MapPointResponseDTO> query = this.criteriaBuilder.createQuery(MapPointResponseDTO.class);

        // where the query comes from
        Root<Accident> root = query.from(Accident.class);

        Predicate predicate = specification.toPredicate(root, query, criteriaBuilder);

        query.where(predicate);

        query.select(
                criteriaBuilder.construct(
                        MapPointResponseDTO.class,
                        root.get("id"),
                        root.get("latitude"),
                        root.get("longitude"),
                        root.get("accidentClassification")
                )
        );


        return entityManager.createQuery(query).getResultList();


    }




    public MapGeographicBoundaryResponseDTO getGeographicStateBoundary(UUID stateId) {

        CriteriaQuery<Tuple> query = criteriaBuilder.createTupleQuery();

        Root<State> root = query.from(State.class);

        // GeoJSON geometry
        Expression<String> geoJson = criteriaBuilder.function(
                "ST_AsGeoJSON",
                String.class,
                root.get("geometry")
        );

        // Bounding box
        Expression<Object> boundingBox = criteriaBuilder.function(
                "Box3D",
                Object.class,
                root.get("geometry")
        );

        Expression<Double> west = criteriaBuilder.function(
                "ST_XMin", Double.class, boundingBox
        );

        Expression<Double> south = criteriaBuilder.function(
                "ST_YMin", Double.class, boundingBox
        );

        Expression<Double> east = criteriaBuilder.function(
                "ST_XMax", Double.class, boundingBox
        );

        Expression<Double> north = criteriaBuilder.function(
                "ST_YMax", Double.class, boundingBox
        );

        // Selected values
        query.multiselect(
                root.get("id").alias("id"),
                root.get("stateName").alias("stateName"),
                geoJson.alias("geometry"),
                west.alias("west"),
                south.alias("south"),
                east.alias("east"),
                north.alias("north")
        );

        // WHERE
        query.where(
                criteriaBuilder.equal(root.get("id"), stateId)
        );

        Tuple result = entityManager
                .createQuery(query)
                .getSingleResult();

        // Deserialize geometry
        JsonNode geometryJson;

        try {
            geometryJson = objectMapper.readTree(
                    result.get("geometry", String.class)
            );
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Could not parse geographic geometry", e
            );
        }

        // Build geometry DTO
        GeographicGeometryDTO geometry = new GeographicGeometryDTO(
                geometryJson.get("type").asString(),
                geometryJson.get("coordinates")
        );

        // Build properties DTO
        GeographicBoundaryPropertiesDTO properties =
                new GeographicBoundaryPropertiesDTO(
                        result.get("id", UUID.class),
                        result.get("stateName", String.class),
                        "STATE"
                );

        // Build Feature DTO
        GeographicBoundaryFeatureDTO feature =
                new GeographicBoundaryFeatureDTO(
                        "Feature",
                        geometry,
                        properties
                );

        // Build bounds DTO
        GeographicBoundsDTO bounds = new GeographicBoundsDTO(
                result.get("west", Double.class),
                result.get("south", Double.class),
                result.get("east", Double.class),
                result.get("north", Double.class)
        );

        return new MapGeographicBoundaryResponseDTO(
                feature,
                bounds
        );
    }


    public MapGeographicBoundaryResponseDTO getGeographicCityBoundary(UUID cityId) {
        CriteriaQuery<Tuple> query = criteriaBuilder.createTupleQuery();

        Root<City> root = query.from(City.class);

        // GeoJSON geometry
        Expression<String> geoJson = criteriaBuilder.function(
                "ST_AsGeoJSON",
                String.class,
                root.get("geometry")
        );

        // Bounding box
        Expression<Object> boundingBox = criteriaBuilder.function(
                "Box3D",
                Object.class,
                root.get("geometry")
        );

        Expression<Double> west = criteriaBuilder.function(
                "ST_XMin", Double.class, boundingBox
        );

        Expression<Double> south = criteriaBuilder.function(
                "ST_YMin", Double.class, boundingBox
        );

        Expression<Double> east = criteriaBuilder.function(
                "ST_XMax", Double.class, boundingBox
        );

        Expression<Double> north = criteriaBuilder.function(
                "ST_YMax", Double.class, boundingBox
        );

        // Selected values
        query.multiselect(
                root.get("id").alias("id"),
                root.get("cityName").alias("cityName"),
                geoJson.alias("geometry"),
                west.alias("west"),
                south.alias("south"),
                east.alias("east"),
                north.alias("north")
        );

        // WHERE
        query.where(
                criteriaBuilder.equal(root.get("id"), cityId)
        );

        Tuple result = entityManager
                .createQuery(query)
                .getSingleResult();

        // Deserialize geometry
        JsonNode geometryJson;

        try {
            geometryJson = objectMapper.readTree(
                    result.get("geometry", String.class)
            );
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Could not parse geographic geometry", e
            );
        }

        // Build geometry DTO
        GeographicGeometryDTO geometry = new GeographicGeometryDTO(
                geometryJson.get("type").asString(),
                geometryJson.get("coordinates")
        );

        // Build properties DTO
        GeographicBoundaryPropertiesDTO properties =
                new GeographicBoundaryPropertiesDTO(
                        result.get("id", UUID.class),
                        result.get("cityName", String.class),
                        "CITY"
                );

        // Build Feature DTO
        GeographicBoundaryFeatureDTO feature =
                new GeographicBoundaryFeatureDTO(
                        "Feature",
                        geometry,
                        properties
                );

        // Build bounds DTO
        GeographicBoundsDTO bounds = new GeographicBoundsDTO(
                result.get("west", Double.class),
                result.get("south", Double.class),
                result.get("east", Double.class),
                result.get("north", Double.class)
        );

        return new MapGeographicBoundaryResponseDTO(
                feature,
                bounds
        );
    }
}
