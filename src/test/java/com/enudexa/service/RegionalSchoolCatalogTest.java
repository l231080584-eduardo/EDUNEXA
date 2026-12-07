package com.enudexa.service;

import com.enudexa.entity.Universidad;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RegionalSchoolCatalogTest {

    private final RegionalSchoolCatalog enabledCatalog = new RegionalSchoolCatalog(true);

    @Test
    void includesMexicoCityAndMexicoStateAddressFormats() {
        assertTrue(enabledCatalog.isRegionalAddress("Coyoacán, Ciudad de México"));
        assertTrue(enabledCatalog.isRegionalAddress("Iztapalapa, CDMX"));
        assertTrue(enabledCatalog.isRegionalAddress("Texcoco, Estado de México"));
        assertTrue(enabledCatalog.isRegionalAddress("Texcoco, México"));
        assertTrue(enabledCatalog.isRegionalAddress("Av. Principal, Naucalpan — Edomex"));
    }

    @Test
    void excludesOtherStatesAndAmbiguousPartialAddresses() {
        assertFalse(enabledCatalog.isRegionalAddress("Zacatecas, Zacatecas"));
        assertFalse(enabledCatalog.isRegionalAddress("Mérida, Yucatán"));
        assertFalse(enabledCatalog.isRegionalAddress("Av. México 123, Querétaro"));
        assertFalse(enabledCatalog.isRegionalAddress(null));
    }

    @Test
    void disabledCatalogExcludesEveryInstitution() {
        RegionalSchoolCatalog disabledCatalog = new RegionalSchoolCatalog(false);
        Universidad campus = Universidad.builder()
                .nombre("Plantel CDMX")
                .direccion("Iztapalapa, Ciudad de México")
                .build();

        assertFalse(disabledCatalog.includes(campus));
        assertFalse(disabledCatalog.isEnabled());
    }
}
