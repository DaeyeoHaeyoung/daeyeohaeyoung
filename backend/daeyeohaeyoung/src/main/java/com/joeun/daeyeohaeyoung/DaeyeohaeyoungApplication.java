package com.joeun.daeyeohaeyoung;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableFeignClients(basePackages = "com.joeun.daeyeohaeyoung.domain.finance.openFeign")
@SpringBootApplication
public class DaeyeohaeyoungApplication {

	public static void main(String[] args) {
		SpringApplication.run(DaeyeohaeyoungApplication.class, args);
	}

}
