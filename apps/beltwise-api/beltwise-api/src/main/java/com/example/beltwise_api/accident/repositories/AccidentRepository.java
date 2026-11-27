package com.example.beltwise_api.accident.repositories;

import com.example.beltwise_api.map.dtos.MapPointResponseDTO;
import com.example.beltwise_api.accident.models.Accident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public interface AccidentRepository extends JpaRepository<Accident, UUID> {


}
