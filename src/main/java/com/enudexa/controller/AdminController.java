package com.enudexa.controller;

import com.enudexa.dto.AdminEstudianteDTO;
import com.enudexa.dto.VinculacionLoginRequest;
import com.enudexa.dto.VinculacionSessionResponse;
import com.enudexa.dto.response.ApiResponse;
import com.enudexa.config.AuthTokenService;
import com.enudexa.entity.Usuario;
import com.enudexa.repository.UsuarioRepository;
import com.enudexa.service.VinculacionAccessService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private final UsuarioRepository usuarioRepository;
    private final VinculacionAccessService accessService;
    private final AuthTokenService authTokenService;

    public AdminController(UsuarioRepository usuarioRepository, VinculacionAccessService accessService,
                           AuthTokenService authTokenService) {
        this.usuarioRepository = usuarioRepository;
        this.accessService = accessService;
        this.authTokenService = authTokenService;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<VinculacionSessionResponse>> login(
            @Valid @RequestBody VinculacionLoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success(accessService.login(request), "Sesión de vinculación iniciada"));
    }

    @GetMapping("/estudiantes")
    public ResponseEntity<List<AdminEstudianteDTO>> getEstudiantes(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        authTokenService.requireVinculacion(authorization);

        // Share only minimum contact data, only for explicit interest and opt-in.
        List<AdminEstudianteDTO> resultado = usuarioRepository
                .findByInteresTecnmTrueAndConsentimientoContactoTrueOrderByFechaRegistroDesc()
                .stream()
                .map(this::toContactDTO)
                .toList();
        return ResponseEntity.ok(resultado);
    }

    private AdminEstudianteDTO toContactDTO(Usuario usuario) {
        return new AdminEstudianteDTO(usuario.getEmail(), usuario.getWhatsapp(), usuario.getInteresTecnm());
    }
}
