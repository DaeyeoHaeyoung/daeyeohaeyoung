package com.joeun.daeyeohaeyoung.domain.noti.repository;

import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotiUserRepository extends JpaRepository<NotiUser, Long> {
    Optional<NotiUser> findByUserId(Long userId);

    List<NotiUser> findAllByUserId(Long userId);
}
