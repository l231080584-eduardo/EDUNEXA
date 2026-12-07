package com.enudexa.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record TestEvaluationRequest(
        @NotNull(message = "El usuario es obligatorio")
        UUID usuarioId,
        @NotNull(message = "La métrica intereses es obligatoria")
        @DecimalMin(value = "0.0", message = "intereses debe ser como mínimo 0.0")
        @DecimalMax(value = "1.0", message = "intereses debe ser como máximo 1.0")
        Double intereses,
        @NotNull(message = "La métrica materias es obligatoria")
        @DecimalMin(value = "0.0", message = "materias debe ser como mínimo 0.0")
        @DecimalMax(value = "1.0", message = "materias debe ser como máximo 1.0")
        Double materias,
        @NotNull(message = "La métrica estiloVida es obligatoria")
        @DecimalMin(value = "0.0", message = "estiloVida debe ser como mínimo 0.0")
        @DecimalMax(value = "1.0", message = "estiloVida debe ser como máximo 1.0")
        Double estiloVida,
        @NotNull(message = "La métrica geolocalizacion es obligatoria")
        @DecimalMin(value = "0.0", message = "geolocalizacion debe ser como mínimo 0.0")
        @DecimalMax(value = "1.0", message = "geolocalizacion debe ser como máximo 1.0")
        Double geolocalizacion,
        Boolean esTecnmIztapalapa1,
        @Size(max = 20000, message = "vectorRespuestas no puede superar 20000 caracteres")
        String vectorRespuestas,
        @Size(max = 4000, message = "topCarrerasJson no puede superar 4000 caracteres")
        String topCarrerasJson,
        @Size(max = 6000, message = "reporteIa no puede superar 6000 caracteres")
        String reporteIa,
        @Size(max = 300, message = "universidadRecomendada no puede superar 300 caracteres")
        String universidadRecomendada
) {
}
