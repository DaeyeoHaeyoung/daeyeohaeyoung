package com.joeun.daeyeohaeyoung.infra.rabbitmq.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitQueueConfig {

    public static final String MAIN_EXCHANGE = "main.exchange";
    public static final String MAIN_QUEUE = "main.queue";
    public static final String MAIN_ROUTING_KEY = "main.routing";

    @Bean
    public DirectExchange mainExchange() {
        return new DirectExchange(MAIN_EXCHANGE);
    }

    @Bean
    public Queue mainQueue() {
        return QueueBuilder.durable(MAIN_QUEUE)
                .withArgument("x-dead-letter-exchange", DeadLetterQueueConfig.DLX_EXCHANGE)
                .withArgument("x-dead-letter-routing-key", DeadLetterQueueConfig.DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Binding mainBinding() {
        return BindingBuilder.bind(mainQueue()).to(mainExchange()).with(MAIN_ROUTING_KEY);
    }
}

