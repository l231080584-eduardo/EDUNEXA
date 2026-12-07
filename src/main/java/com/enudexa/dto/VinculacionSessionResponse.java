package com.enudexa.dto;

import java.time.Instant;

public record VinculacionSessionResponse(String token, String email, Instant expiresAt) {}
