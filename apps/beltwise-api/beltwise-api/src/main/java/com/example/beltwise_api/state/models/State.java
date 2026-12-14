package com.example.beltwise_api.state.models;

import com.example.beltwise_api.city.models.City;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.locationtech.jts.geom.MultiPolygon;

import java.util.List;
import java.util.UUID;



@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table
public class State {
    @Id
    private UUID id;

    @Column(name = "state_code")
    private String stateCode;

    @Column(name = "state_name")
    private String stateName;

    @Column(name = "normalized_name")
    private String normalizedName;

    @Column(name = "ibge_code")
    private String ibgeCode;

    @Column(name = "source_relation_id")
    private Integer sourceRelationId;

    @Column(name = "admin_level")
    private Integer adminLevel;

    @Column(name = "source_name")
    private String sourceName;

    @OneToMany(mappedBy = "state")
    private List<City> cities;

    @Column(name = "geometry", columnDefinition = "geometry(MultiPolygon, 4326)")
    private MultiPolygon geometry;


}
