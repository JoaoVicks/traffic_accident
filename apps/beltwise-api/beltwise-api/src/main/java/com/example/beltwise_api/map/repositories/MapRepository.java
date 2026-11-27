package com.example.beltwise_api.map.repositories;


import com.example.beltwise_api.accident.models.Accident;
import com.example.beltwise_api.map.dtos.MapPointResponseDTO;
import com.example.beltwise_api.map.enums.MapPointEnum;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class MapRepository {


    private final EntityManager entityManager;
    private final CriteriaBuilder criteriaBuilder;

    public MapRepository(EntityManager entityManager){

        this.entityManager = entityManager;
        this.criteriaBuilder = this.entityManager.getCriteriaBuilder();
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


}
