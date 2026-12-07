package com.enudexa.controller;

import com.enudexa.dto.UsuarioLoginRequest;
import com.enudexa.dto.UsuarioRegistroRequest;
import com.enudexa.dto.UsuarioResponse;
import com.enudexa.dto.AuthResponse;
import com.enudexa.dto.response.ApiResponse;
import com.enudexa.config.AuthTokenService;
import com.enudexa.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;
    private final AuthTokenService authTokenService;

    public UsuarioController(UsuarioService usuarioService, AuthTokenService authTokenService) {
        this.usuarioService = usuarioService;
        this.authTokenService = authTokenService;
    }

    @PostMapping("/registro")
    public ResponseEntity<ApiResponse<AuthResponse>> registrar(
            @Valid @RequestBody UsuarioRegistroRequest request) {
        UsuarioResponse usuario = usuarioService.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(AuthResponse.from(usuario, authTokenService.issue(usuario.id())), "Usuario registrado correctamente"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody UsuarioLoginRequest request) {
        UsuarioResponse usuario = usuarioService.login(request);
        return ResponseEntity.ok(ApiResponse.success(
                AuthResponse.from(usuario, authTokenService.issue(usuario.id())), "Inicio de sesión exitoso"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UsuarioResponse>> obtenerPorId(
            @PathVariable UUID id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (!id.equals(authTokenService.requireUserId(authorization))) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes consultar otra cuenta");
        }
        return ResponseEntity.ok(ApiResponse.success(usuarioService.obtenerPorId(id), "Usuario encontrado"));
    }
}
