package com.enudexa.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

import java.time.LocalDateTime;

@Entity
@Table(name = "resultados_test")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class ResultadoTest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(nullable = false, updatable = false)
    @EqualsAndHashCode.Include
    private Long id;

    @CreationTimestamp
    @Column(name = "fecha_creacion", updatable = false, nullable = false)
    private LocalDateTime fechaCreacion;

    @Column(name = "puntaje_general")
    private Double puntajeGeneral;

    @Column(name = "carrera_sugerida")
    private String carreraSugerida;

    @CreationTimestamp
    @Column(name = "fecha_evaluacion", nullable = false)
    @Builder.Default
    private LocalDateTime fechaEvaluacion = LocalDateTime.now();

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column
    private String vectorRespuestas;

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column
    private String topCarrerasJson;

    @JdbcTypeCode(SqlTypes.LONGVARCHAR)
    @Column
    private String reporteIa;

    private Double puntajeMatch;

    @Column(name = "universidad_recomendada", length = 255)
    private String universidadRecomendada;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    @ToString.Exclude
    @JsonIgnore
    private Usuario usuario;

    @PrePersist
    public void prePersist() {
        if (fechaEvaluacion == null) {
            fechaEvaluacion = LocalDateTime.now();
        }
    }
}
