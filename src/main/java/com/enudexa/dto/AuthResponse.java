package com.enudexa.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record AuthResponse(
        String token,
        UUID id,
        String nombre,
        String email,
        String whatsapp,
        Boolean interesTecnm,
        Boolean consentimientoContacto,
        LocalDateTime fechaRegistro
) {
    public static AuthResponse from(UsuarioResponse usuario, String token) {
        return new AuthResponse(token, usuario.id(), usuario.nombre(), usuario.email(), usuario.whatsapp(),
                usuario.interesTecnm(), usuario.consentimientoContacto(), usuario.fechaRegistro());
    }
}
