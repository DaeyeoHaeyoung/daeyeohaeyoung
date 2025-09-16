package com.joeun.daeyeohaeyoung.global.config;

import com.joeun.daeyeohaeyoung.global.config.props.AppAwsProperties;
import com.joeun.daeyeohaeyoung.global.config.props.AppS3Properties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@Configuration
@EnableJpaAuditing
@EnableConfigurationProperties({AppAwsProperties.class, AppS3Properties.class})
public class AppConfig {}