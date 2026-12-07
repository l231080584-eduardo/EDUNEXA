package com.enudexa.service;

import com.enudexa.dto.MatchResultResponse;
import com.enudexa.dto.TestEvaluationRequest;
import com.enudexa.entity.ResultadoTest;
import com.enudexa.entity.Usuario;
import com.enudexa.repository.ResultadoTestRepository;
import com.enudexa.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.Objects;

@Service
public class EvaluacionService {

    private static final double BONO_IZTAPALAPA_1 = 0.10;

    private final ResultadoTestRepository resultadoTestRepository;
    private final UsuarioRepository usuarioRepository;
    private final ObjectMapper objectMapper;

    public EvaluacionService(ResultadoTestRepository resultadoTestRepository,
                             UsuarioRepository usuarioRepository,
                             ObjectMapper objectMapper) {
        this.resultadoTestRepository = resultadoTestRepository;
        this.usuarioRepository = usuarioRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public MatchResultResponse evaluar(TestEvaluationRequest request) {
        Usuario usuario = usuarioRepository.findById(request.usuarioId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "No existe el usuario con id " + request.usuarioId()));

        boolean esIztapalapa1 = Boolean.TRUE.equals(usuario.getInteresTecnm());
        double score = normalizar(request.intereses()) * 0.35
                + normalizar(request.materias()) * 0.35
                + normalizar(request.estiloVida()) * 0.15
                + normalizar(request.geolocalizacion()) * 0.15
                + (esIztapalapa1 ? BONO_IZTAPALAPA_1 : 0.0);
        score = Math.min(1.0, score);
        String carreraSugerida = null;
        try {
            List<String> carreras = objectMapper.readValue(
                    request.topCarrerasJson() != null ? request.topCarrerasJson() : "[]",
                    new TypeReference<List<String>>() {}
            );
            if (carreras != null && !carreras.isEmpty()) {
                carreraSugerida = carreras.get(0);
            }
        } catch (Exception ignored) {
            // If parsing fails, carreraSugerida remains null
        }

        ResultadoTest resultado = ResultadoTest.builder()
                .usuario(usuario)
                .vectorRespuestas(request.vectorRespuestas())
                .topCarrerasJson(request.topCarrerasJson())
                .reporteIa(request.reporteIa())
                .puntajeGeneral(score)
                .puntajeMatch(score)
                .carreraSugerida(carreraSugerida)
                .universidadRecomendada(request.universidadRecomendada())
                .build();

        ResultadoTest guardado = resultadoTestRepository.save(resultado);
        return new MatchResultResponse(guardado.getId(), usuario.getId(), score, esIztapalapa1);
    }

    @Transactional(readOnly = true)
    public List<ResultadoTest> obtenerResultados(UUID usuarioId) {
        return resultadoTestRepository.findByUsuarioId(Objects.requireNonNull(usuarioId, "usuarioId"));
    }

    private double normalizar(Double valor) {
        if (valor == null) {
            return 0.0;
        }
        return Math.max(0.0, Math.min(1.0, valor));
    }
}
