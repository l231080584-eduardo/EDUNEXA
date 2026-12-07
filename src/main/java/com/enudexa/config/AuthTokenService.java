package com.enudexa.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Component
public class AuthTokenService {

    private static final String TOKEN_PREFIX = "Bearer ";
    private static final String SIGNING_ALGORITHM = "HmacSHA256";
    private static final long TOKEN_LIFETIME_SECONDS = 60 * 60;
    public static final long VINCULACION_TOKEN_LIFETIME_SECONDS = 60 * 60;
    private static final String STUDENT_ROLE = "STUDENT";
    private static final String VINCULACION_ROLE = "VINCULACION";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final String TOKEN_HEADER = URL_ENCODER.encodeToString(
            "{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));

    private final byte[] secret;
    private final ObjectMapper objectMapper;

    public AuthTokenService(@Value("${app.auth.secret:}") String configuredSecret, ObjectMapper objectMapper) {
        if (configuredSecret == null || configuredSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("APP_AUTH_SECRET debe contener al menos 32 bytes aleatorios.");
        }
        this.secret = configuredSecret.getBytes(StandardCharsets.UTF_8);
        this.objectMapper = objectMapper;
    }

    public String issue(UUID userId) {
        return issue(userId, STUDENT_ROLE, TOKEN_LIFETIME_SECONDS);
    }

    public String issueVinculacion(UUID identity) {
        return issue(identity, VINCULACION_ROLE, VINCULACION_TOKEN_LIFETIME_SECONDS);
    }

    private String issue(UUID userId, String role, long lifetimeSeconds) {
        long expiresAt = Instant.now().getEpochSecond() + lifetimeSeconds;
        String payload = URL_ENCODER.encodeToString(
                ("{\"sub\":\"" + userId + "\",\"role\":\"" + role + "\",\"exp\":" + expiresAt + "}")
                        .getBytes(StandardCharsets.UTF_8));
        String unsignedToken = TOKEN_HEADER + "." + payload;
        return unsignedToken + "." + URL_ENCODER.encodeToString(sign(unsignedToken));
    }

    public UUID requireUserId(String authorizationHeader) {
        TokenIdentity identity = verify(authorizationHeader);
        if (!STUDENT_ROLE.equals(identity.role())) throw unauthorized();
        return identity.userId();
    }

    public void requireVinculacion(String authorizationHeader) {
        TokenIdentity identity = verify(authorizationHeader);
        if (!VINCULACION_ROLE.equals(identity.role())) throw unauthorized();
    }

    private TokenIdentity verify(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith(TOKEN_PREFIX)) {
            throw unauthorized();
        }

        try {
            String[] parts = authorizationHeader.substring(TOKEN_PREFIX.length()).split("\\.", -1);
            if (parts.length != 3 || !parts[0].equals(TOKEN_HEADER)) throw unauthorized();

            byte[] suppliedSignature = URL_DECODER.decode(parts[2]);
            byte[] expectedSignature = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expectedSignature, suppliedSignature)) throw unauthorized();

            JsonNode claims = objectMapper.readTree(URL_DECODER.decode(parts[1]));
            String subject = claims.path("sub").asText("");
            String role = claims.path("role").asText("");
            long expiresAt = claims.path("exp").asLong(0);
            if (expiresAt <= Instant.now().getEpochSecond()) throw unauthorized();
            if (!STUDENT_ROLE.equals(role) && !VINCULACION_ROLE.equals(role)) throw unauthorized();
            return new TokenIdentity(UUID.fromString(subject), role);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw unauthorized();
        }
    }

    private record TokenIdentity(UUID userId, String role) {}

    private byte[] sign(String value) {
        try {
            Mac mac = Mac.getInstance(SIGNING_ALGORITHM);
            mac.init(new SecretKeySpec(secret, SIGNING_ALGORITHM));
            return mac.doFinal(value.getBytes(StandardCharsets.US_ASCII));
        } catch (Exception exception) {
            throw new IllegalStateException("No se pudo firmar la sesión.", exception);
        }
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión inválida o vencida");
    }
}
