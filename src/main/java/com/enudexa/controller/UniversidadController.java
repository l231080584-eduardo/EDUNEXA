package com.enudexa.controller;

import com.enudexa.entity.Universidad;
import com.enudexa.dto.RegionalCatalogStatusResponse;
import com.enudexa.dto.response.ApiResponse;
import com.enudexa.repository.UniversidadRepository;
import com.enudexa.service.RegionalSchoolCatalog;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import com.enudexa.util.TecnmCampusMatcher;

@RestController
@RequestMapping("/universidades")
@RequiredArgsConstructor
public class UniversidadController {

    private final UniversidadRepository universidadRepository;
    private final RegionalSchoolCatalog regionalCatalog;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Universidad>>> obtenerTodas() {
        List<Universidad> universidades = regionalCatalog.isEnabled()
                ? universidadRepository.findAll().stream().filter(regionalCatalog::includes).toList()
                : List.of();
        return ResponseEntity.ok(ApiResponse.success(universidades, "Instituciones regionales obtenidas"));
    }

    @GetMapping("/catalogo/estado")
    public ResponseEntity<ApiResponse<RegionalCatalogStatusResponse>> obtenerEstadoCatalogoRegional() {
        return ResponseEntity.ok(ApiResponse.success(
                new RegionalCatalogStatusResponse(regionalCatalog.isEnabled(), RegionalSchoolCatalog.SCOPE),
                "Estado del catálogo regional"));
    }

    @GetMapping("/tecnm")
    public ResponseEntity<ApiResponse<List<Universidad>>> obtenerTecNM() {
        List<Universidad> universidades = universidadRepository.findAll().stream()
                .filter(regionalCatalog::includes)
                .filter(this::esInstitutoTecnologico)
                .toList();
        return ResponseEntity.ok(ApiResponse.success(universidades, "Universidades TecNM obtenidas"));
    }

    @GetMapping("/iztapalapa1")
    public ResponseEntity<ApiResponse<List<Universidad>>> obtenerIztapalapa1() {
        return ResponseEntity.ok(ApiResponse.success(
                regionalCatalog.isEnabled() ? universidadRepository.findByEsTecnmIztapalapa1True() : List.of(),
                "Universidades Iztapalapa 1 obtenidas"));
    }

    private boolean esInstitutoTecnologico(Universidad universidad) {
        return TecnmCampusMatcher.isTecnmCampus(universidad);
    }
}
