package com.joeun.daeyeohaeyoung.global.annotation;

import com.joeun.daeyeohaeyoung.global.util.generator.SnowflakeIdGenerator;
import org.hibernate.annotations.IdGeneratorType;
import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import static java.lang.annotation.ElementType.*;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

@IdGeneratorType(SnowflakeIdGenerator.class)
@Target({FIELD, METHOD})
@Retention(RUNTIME)
public @interface SnowflakeId {
}
