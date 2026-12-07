package com.enudexa.service;

import com.enudexa.config.AuthTokenService;
import com.enudexa.dto.VinculacionLoginRequest;
import com.enudexa.dto.VinculacionSessionResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VinculacionAccessService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCK_MILLIS = 15 * 60 * 1000L;

    private final Map<String, String> accounts;
    private final AuthTokenService authTokenService;
    private final ConcurrentHashMap<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public VinculacionAccessService(
            @Value("${VINCULACION_ACCOUNTS:}") String configuredAccounts,
            AuthTokenService authTokenService) {
        this.accounts = parseAccounts(configuredAccounts);
        this.authTokenService = authTokenService;
    }

    public VinculacionSessionResponse login(VinculacionLoginRequest request) {
        if (accounts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El acceso de vinculación no está configurado en el servidor.");
        }
        String email = normalize(request.email());
        String configuredPassword = accounts.get(email);
        if (configuredPassword == null) {
            throw invalidCredentials();
        }

        long now = System.currentTimeMillis();
        AttemptWindow window = attempts.computeIfAbsent(email, ignored -> new AttemptWindow());
        synchronized (window) {
            if (window.blockedUntil > now) {
                throw tooManyAttempts(window.blockedUntil - now);
            }
            if (!MessageDigest.isEqual(
                    configuredPassword.getBytes(StandardCharsets.UTF_8),
                    request.password().getBytes(StandardCharsets.UTF_8))) {
                window.failures++;
                if (window.failures >= MAX_FAILED_ATTEMPTS) {
                    window.blockedUntil = now + LOCK_MILLIS;
                    window.failures = 0;
                    throw tooManyAttempts(LOCK_MILLIS);
                }
                throw invalidCredentials();
            }
            attempts.remove(email, window);
        }

        UUID identity = UUID.nameUUIDFromBytes(("edunexa-vinculacion:" + email).getBytes(StandardCharsets.UTF_8));
        String token = authTokenService.issueVinculacion(identity);
        return new VinculacionSessionResponse(token, email, Instant.now().plusSeconds(AuthTokenService.VINCULACION_TOKEN_LIFETIME_SECONDS));
    }

    private Map<String, String> parseAccounts(String configuredAccounts) {
        Map<String, String> parsed = new HashMap<>();
        if (configuredAccounts == null || configuredAccounts.isBlank()) return Map.of();

        for (String entry : configuredAccounts.split(",")) {
            int separator = entry.indexOf(':');
            if (separator < 1 || separator == entry.length() - 1) {
                throw new IllegalStateException("VINCULACION_ACCOUNTS debe usar email:contraseña por cuenta, separadas por comas.");
            }
            String email = normalize(entry.substring(0, separator));
            String password = entry.substring(separator + 1).trim();
            if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")
                    || password.length() < 16
                    || password.contains(",")) {
                throw new IllegalStateException("Cada cuenta de vinculación requiere un correo válido y una contraseña de al menos 16 caracteres.");
            }
            if (parsed.putIfAbsent(email, password) != null) {
                throw new IllegalStateException("VINCULACION_ACCOUNTS no puede repetir correos.");
            }
        }
        return Map.copyOf(parsed);
    }

    private String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
    }

    private ResponseStatusException tooManyAttempts(long remainingMillis) {
        long seconds = Math.max(1, (remainingMillis + 999) / 1000);
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                "Demasiados intentos. Espera " + seconds + " segundos antes de volver a intentar.");
    }

    private static final class AttemptWindow {
        private int failures;
        private long blockedUntil;
    }
}
