package com.enudexa.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Adds conflict targets required by the idempotent PostgreSQL catalog importer. */
@Component
@Order(0)
@ConditionalOnProperty(name = "edunexa.database.dialect", havingValue = "postgresql")
public class PostgresIngestionSchemaInitializer implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    public PostgresIngestionSchemaInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS edunexa_uq_carreras_nombre ON app.carreras (nombre)");
        jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS edunexa_uq_universidades_nombre ON app.universidades (nombre)");
        jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS edunexa_uq_universidad_carrera ON app.universidad_carrera (universidad_id, carrera_id)");
    }
}
