package com.enudexa.service;

import com.enudexa.entity.Universidad;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.Locale;

/** Keeps the public school directory within the requested Mexico City region. */
@Component
public class RegionalSchoolCatalog {

    public static final String SCOPE = "Ciudad de México y Estado de México";

    private final boolean enabled;

    public RegionalSchoolCatalog(
            @Value("${edunexa.catalogo.regional-habilitado:true}") boolean enabled) {
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean includes(Universidad university) {
        return enabled && university != null
                && (university.isEsTecnmIztapalapa1() || isRegionalAddress(university.getDireccion()));
    }

    public boolean isRegionalAddress(String address) {
        if (address == null || address.isBlank()) return false;
        String normalized = Normalizer.normalize(address, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", " ")
                .trim();

        return endsInState(normalized, "ciudad de mexico")
                || endsInState(normalized, "distrito federal")
                || endsInState(normalized, "cdmx")
                || endsInState(normalized, "estado de mexico")
                || endsInState(normalized, "edomex")
                // The national directory stores Edomex as "México" in nom_ent.
                || endsInState(normalized, "mexico");
    }

    private boolean endsInState(String address, String state) {
        return address.equals(state) || address.endsWith(", " + state)
                || address.endsWith(" — " + state) || address.endsWith(" - " + state);
    }
}
