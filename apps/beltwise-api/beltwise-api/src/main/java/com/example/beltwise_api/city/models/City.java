package com.example.beltwise_api.city.models;

import com.example.beltwise_api.accident.models.Accident;
import com.example.beltwise_api.road.models.Road;
import com.example.beltwise_api.state.models.State;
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
public class City {

    @Id
    private UUID id;

    @Column(name = "city_name")
    private String cityName;

    @ManyToMany()
    @JoinTable(
            name = "road_cities_city",
            joinColumns = @JoinColumn(name = "city_id"),
            inverseJoinColumns = @JoinColumn(name = "road_id")
    )
    private List<Road> roads;

    @ManyToOne
    @JoinColumn(name = "state_id")
    private State state;

    @OneToMany(mappedBy = "city")
    private List<Accident> accidents;

    @Column(name = "normalized_name")
    private String normalizedName;

    @Column(name = "geometry", columnDefinition = "geometry(MultiPolygon, 4326)")
    private MultiPolygon geometry;

    @Column(name = "ibge_code")
    private String ibgeCode;

    @Column(name = "state_ibge_code")
    private String stateIbgeCode;

    @Column(name = "source_relation_id")
    private Integer sourceRelationId;

    @Column(name = "admin_level")
    private Integer adminLevel;

    @Column(name = "source_name")
    private String sourceName;



}
