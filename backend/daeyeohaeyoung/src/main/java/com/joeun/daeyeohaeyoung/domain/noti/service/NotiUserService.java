package com.joeun.daeyeohaeyoung.domain.noti.service;

import com.joeun.daeyeohaeyoung.domain.noti.dto.NotiUserDisableRequest;
import com.joeun.daeyeohaeyoung.domain.noti.dto.NotiUserRequest;
import com.joeun.daeyeohaeyoung.domain.noti.entity.DeviceInfo;
import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiUser;
import com.joeun.daeyeohaeyoung.domain.noti.repository.NotiUserRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class NotiUserService {

    private final NotiUserRepository notiUserRepository;
    private final UserRepository userRepository;

    @Transactional
    public void createNotiUser(Long userId, NotiUserRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + userId));

        NotiUser notiUser = NotiUser.builder()
                .user(user)
                .deviceInfo(DeviceInfo.builder()
                        .deviceType(request.deviceType())
                        .token(request.token())
                        .build())
                .isActive(true)
                .build();
        notiUserRepository.save(notiUser);
    }

    @Transactional(readOnly = true)
    public NotiUser findNotiUserById(Long id) {
        return notiUserRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("NotiUser not found with id: " + id));
    }

    @Transactional
    public void deleteNotiUser(Long id) {
        NotiUser notiUser = findNotiUserById(id);
        notiUserRepository.delete(notiUser);
    }

    @Transactional(readOnly = true)
    public NotiUser findNotiUserByUserId(Long userId) {
        return notiUserRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("NotiUser not found for userId: " + userId));
    }

    @Transactional
    public void disableNotiUser(Long userId, NotiUserDisableRequest request) {
        Optional<NotiUser> notiUser = notiUserRepository.findByUserId(userId);
        if (notiUser.isEmpty()) {
            throw new IllegalArgumentException("NotiUser not found for userId: " + userId);
        }
        notiUser.get().setActive(request.isActive());
    }
}
