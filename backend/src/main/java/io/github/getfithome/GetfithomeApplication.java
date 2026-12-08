package io.github.getfithome;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class GetfithomeApplication {

	@Value("${app.some}")
	private String some;

	public static void main(String[] args) {
		SpringApplication.run(GetfithomeApplication.class, args);

	}

}
