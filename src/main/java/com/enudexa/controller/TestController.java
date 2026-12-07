package com.enudexa.controller;

import com.enudexa.dto.MatchResultResponse;
import com.enudexa.dto.TestEvaluationRequest;
import com.enudexa.dto.response.ApiResponse;
import com.enudexa.config.AuthTokenService;
import com.enudexa.service.EvaluacionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/test")
public class TestController {

    private final EvaluacionService evaluacionService;
    private final AuthTokenService authTokenService;

    public TestController(EvaluacionService evaluacionService, AuthTokenService authTokenService) {
        this.evaluacionService = evaluacionService;
        this.authTokenService = authTokenService;
    }

    @PostMapping("/evaluate")
    public ResponseEntity<ApiResponse<MatchResultResponse>> evaluate(
            @Valid @RequestBody TestEvaluationRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (!request.usuarioId().equals(authTokenService.requireUserId(authorization))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes guardar resultados de otra cuenta");
        }
        return ResponseEntity.ok(ApiResponse.success(
                evaluacionService.evaluar(request), "Evaluación creada correctamente"));
    }

    @GetMapping("/resultados")
    public ResponseEntity<ApiResponse<List<MatchResultResponse>>> resultados(
            @RequestParam UUID usuarioId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (!usuarioId.equals(authTokenService.requireUserId(authorization))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes consultar resultados de otra cuenta");
        }
        List<MatchResultResponse> respuesta = evaluacionService.obtenerResultados(usuarioId).stream()
                .map(resultado -> new MatchResultResponse(
                        resultado.getId(),
                        resultado.getUsuario().getId(),
                        resultado.getPuntajeMatch() == null ? 0.0 : resultado.getPuntajeMatch(),
                        false))
                .toList();
        return ResponseEntity.ok(ApiResponse.success(respuesta, "Resultados obtenidos correctamente"));
    }
}
