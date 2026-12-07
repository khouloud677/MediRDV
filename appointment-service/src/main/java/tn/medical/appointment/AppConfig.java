package tn.medical.appointment;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.KafkaAdmin;
import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.web.client.RestClient;

@Configuration
public class AppConfig {

    @Bean
    @LoadBalanced
    RestClient.Builder loadBalancedRestClientBuilder() {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(2000);
        f.setReadTimeout(5000);
        return RestClient.builder().requestFactory(f);
    }

    /** "http://doctor-service" is resolved through Eureka by the load balancer. */
    @Bean
    DoctorClient doctorClient(@LoadBalanced RestClient.Builder builder) {
        return new DoctorClient(builder.baseUrl("http://doctor-service").build());
    }

    @Bean
    TopicExchange appointmentsExchange(@Value("${app.messaging.exchange}") String name) {
        return new TopicExchange(name, true, false);
    }

    @Bean
    NewTopic appointmentsTopic(@Value("${app.messaging.kafka-topic}") String name) {
        return TopicBuilder.name(name).partitions(1).replicas(1).build();
    }
}
