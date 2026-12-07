package com.enudexa.util;

import com.enudexa.entity.Universidad;

import java.net.URI;
import java.text.Normalizer;
import java.util.Locale;

/** Shared catalog rule for recognizing official TecNM campuses. */
public final class TecnmCampusMatcher {

    private TecnmCampusMatcher() {}

    public static boolean isTecnmCampus(Universidad university) {
        if (university == null) return false;
        if (university.isEsTecnmIztapalapa1()) return true;

        String name = normalize(university.getNombre());
        if (name.contains("TECNM")
                || name.contains("TECNOLOGICO NACIONAL DE MEXICO")
                || name.contains("INSTITUTO TECNOLOGICO")) {
            return true;
        }

        String host = hostOf(university.getSitioWeb());
        return host != null && (host.equals("tecnm.mx") || host.endsWith(".tecnm.mx"));
    }

    private static String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT);
    }

    private static String hostOf(String website) {
        if (website == null || website.isBlank()) return null;
        try {
            String host = URI.create(website).getHost();
            return host == null ? null : host.toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }
}
