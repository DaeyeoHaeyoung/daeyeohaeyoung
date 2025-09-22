package com.joeun.daeyeohaeyoung;

import com.joeun.daeyeohaeyoung.domain.finance.entity.ActiveRentalView;
import com.joeun.daeyeohaeyoung.domain.finance.repository.ActiveRentalViewRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class DaeyeohaeyoungApplicationTests {

	@Test
	void contextLoads() {
	}

	@Autowired
	private ActiveRentalViewRepository repository;

	@Test
	void testActiveRentalView() {
		List<ActiveRentalView> list = repository.findAll();
		list.forEach(v -> {
			System.out.println(v.getRentalId() + " / " + v.getPostedBalance());
		});
	}


	@Test
	void testDueForRelease() {
		List<ActiveRentalView> due = repository.findDueForRelease(LocalDateTime.now());

		System.out.printf("%-10s %-25s %-10s%n", "rentalId", "scheduledReleaseAt", "amount");
		System.out.println("-----------------------------------------------------------");

		for (ActiveRentalView v : due) {
			System.out.printf("%-10d %-25s %-10d%n",
					v.getRentalId(),
					v.getNextReleaseAt(),
					v.getPostedBalance());
		}
	}

}
