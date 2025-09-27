package com.joeun.daeyeohaeyoung.domain.user.service;

import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import com.joeun.daeyeohaeyoung.domain.auth.repository.UserOAuthRepository;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupResponse;
import com.joeun.daeyeohaeyoung.domain.finance.entity.UserBankAccount;
import com.joeun.daeyeohaeyoung.domain.finance.repository.UserBankAccountRepository;
import com.joeun.daeyeohaeyoung.domain.finance.service.UserKeyLookupService;
import com.joeun.daeyeohaeyoung.domain.user.dto.RegistUserTempDto;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileCreateRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileEditRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserRole;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.DbAccountResolver;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserTempRedisRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserOAuthRepository userOAuthRepository;
    private final UserTempRedisRepository userTempRedisRepository;
    private final UserKeyLookupService userKeyLookupService;
    private final UserReliabilityService userReliabilityService;
    private final UserBankAccountRepository userBankAccountRepository;
    private final DbAccountResolver dbAccountResolver;

    @Transactional(readOnly = true)
    public Optional<User> findById(Long userId) {
        return userRepository.findById(userId);
    }

    @Transactional
    public void createTempUser(RegistUserTempDto dto) {
        if (userOAuthRepository.findWithUserBySubAndProvider(dto.sub(), dto.provider()).isPresent()) {
            throw new IllegalStateException("User already exists");
        }

        userTempRedisRepository.save(dto.sub(), dto);
    }

    @Transactional
    public Long registerUser(UserProfileCreateRequest request, String sub) {
        RegistUserTempDto dto = userTempRedisRepository.findByKey(sub);
        if (dto == null) {
            throw new IllegalStateException("Temporary user not found");
        }

        UserKeyLookupRequest userKeyReq = new UserKeyLookupRequest(request.email());
        UserKeyLookupResponse userKeyResp = userKeyLookupService.lookup(userKeyReq);
        String userKey = userKeyResp.getUserKey();

        User user = User.builder()
            .name(dto.name())
            .email(request.email())
            .profileImage(dto.profileImage())
            .role(UserRole.USER)
            .phoneNumber(request.phoneNumber())
            .userKey(userKey)
            .build();

        UserOAuth userOAuth = UserOAuth.builder()
            .sub(dto.sub())
            .provider(dto.provider())
            .user(user)
            .build();

        user = userRepository.save(user);
        userOAuthRepository.save(userOAuth);
        userReliabilityService.ensureCreated(user.getId());

        // userBankAccount 행 생성
        UserBankAccount userAccount = UserBankAccount.builder()
            .userId(user.getId())
            .accountNo(request.accountNo())
            .build();

        userBankAccountRepository.save(userAccount);

        return user.getId();
    }

    @Transactional(readOnly = true)
    public UserResponse getUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("User not found"));
        return UserResponse.from(user);
    }

    @Transactional
    public void updateUserProfile(Long userId, UserProfileEditRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("User not found"));

        user.update(request.name());
        if (request.profileImage() != null && !request.profileImage().isEmpty()
        && !request.profileImage().equals(user.getProfileImage())) {
            user.updateProfileImage(request.profileImage());
        }
    }

    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("User not found"));
        userRepository.delete(user);
    }

    @Transactional(readOnly = true)
    public ValidEmailResponse isEmailTaken(String email) {
        boolean exists = userRepository.existsByEmail(email);
        return ValidEmailResponse.builder()
                .result(!exists)
                .build();
    }
}
