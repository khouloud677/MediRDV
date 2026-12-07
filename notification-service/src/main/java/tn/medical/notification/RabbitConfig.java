package tn.medical.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    @Bean
    TopicExchange appointmentsExchange(@Value("${app.messaging.exchange}") String name) {
        return new TopicExchange(name, true, false);
    }

    @Bean
    Queue notificationQueue(@Value("${app.messaging.queue}") String name) {
        return QueueBuilder.durable(name).build();
    }

    @Bean
    Binding binding(Queue notificationQueue, TopicExchange appointmentsExchange) {
        return BindingBuilder.bind(notificationQueue).to(appointmentsExchange).with("appointment.*");
    }

    /** JSON -> record; the target type is inferred from the listener method parameter. */
    @Bean
    MessageConverter jsonConverter(ObjectMapper mapper) {
        return new Jackson2JsonMessageConverter(mapper);
    }
}
