# 지역 기반 대여 플랫폼 - 대여해영

<p align="center">
  <img src="resources/1-screen.jpg" width="30%" />
  <img src="resources/2-screen.jpg" width="30%" />
  <img src="resources/3-screen.jpg" width="30%" />
</p>

<!-- 아래 3장 -->
<p align="center">
  <img src="resources/4-screen.jpg" width="30%" />
  <img src="resources/5-screen.jpg" width="30%" />
  <img src="resources/6-screen.jpg" width="30%" />
</p>

<br/>

# 1. Project Overview (프로젝트 개요)
- 프로젝트 이름: 대여해영 - 지역 기반 대여 플랫폼
- 프로젝트 설명: 안전 결제, AI 기반 신뢰도 평가, 위치·개인화 추천, 전자 서명 기반 계약 자동화를 결합한 지역 기반 대여 플랫폼

<br/>
<br/>

# 2. Team Members (팀원 및 팀 소개)
|                                                 신승용                                                  |                           윤규성                            |                          이지혜                          |
|:----------------------------------------------------------------------------------------------------:|:--------------------------------------------------------:|:-----------------------------------------------------:|
|                    <img src="https://github.com/sso9594.png" width="70%" alt=""/>                    | <img src="https://github.com/kyusung22.png" width="70%"> | <img src="https://github.com/Jihye511.png" width=70%> |
|                                                PM FE                                                 |                            FE                            |                          FE                           |
| 인증 기능, 채팅 기능 <br>추천 시스템 구현, 유저 행동 추적 파이프라인 구축<br>CI/CD 및 모니터링 등 인프라 구축 |        금융망 API 연동 <br> 애스크로 정산 <br> 사용자 신뢰도 기능 구현        |     대여 물품 CRUD <br> QR을 통한 대여/반납 로직 <br> 전자서명 구현      |

|                          길태은                           |                          안수진                           |                            방승철                             |
|:------------------------------------------------------:|:------------------------------------------------------:|:----------------------------------------------------------:|
| <img src="https://github.com/TaeeunKil.png" width="70%"> | <img src="https://github.com/bellecode20.png" width="70%"> | <img src="https://github.com/grayson1999.png" width="70%"> |
|                           BE                           |                           BE                           |                             BE                             |
|     사용자 인증 <br> QR 생성 및 전자서명 흐름 <br> 계좌 인증 및 진행 <br> UI 수정/ 서버 드리븐     |         1:1 실시간 채팅 <br> 물품 게시글 업로드/수정/삭제 <br> 마이페이지 -판매게시글/대여 게시글 조회 <br> UI 수정/ 서버 드리븐          |       AI 기반 신뢰도 시스템 구축 <br> 챗봇 기능 구현 <br> 게시글 필터링 구현       |

<br/>
<br/>

# 3. Key Features (주요 기능)

안전 결제, 신뢰도 평가, 위치·개인화 추천, 전자 서명 기반 계약 자동화를 결합한 **C2C 대여 플랫폼**입니다.

1. **대여료 안전 결제**

  * 대여료 및 연체료를 안전하게 결제/정산할 수 있는 시스템 제공
  * 에스크로 기반 결제 및 자동 정산 지원

2. **지역 기반 / 개인화 추천 서비스**

  * 사용자 위치 기반 대여 아이템 검색
  * 개인화 추천 알고리즘을 통한 맞춤형 대여 아이템 추천

3. **전자 서명 기반 계약 지원**

  * 전자 서명 기술을 활용해 대여 계약을 자동화
  * 법적 효력 확보를 통한 안전한 거래 환경 제공

4. **매너온도(신뢰도) 시스템**

  * 대여 경험과 거래 이력 기반 사용자 신뢰도 점수 부여
  * 안전하고 투명한 C2C 거래 환경 조성

5. **대여료 + 연체료 관리 시스템**

  * 대여 기간, 연체 기간에 따른 요금 자동 계산
  * 대여료·연체료 통합 관리 및 알림 기능 지원

<br/>
<br/>

# 4. Project Architecture (프로젝트 아키텍처)

![img.png](resources/architecture.png)


<br/>
<br/>

# 5. ERD Diagram (ERD 다이어그램)

<img src="resources/erd.png" alt="erd" width="100%">


<br/>
<br/>

# 6. Technology Stack (기술 스택)
## 6.1 Language
| JAVA                                                  | Python                                                    | JS | TS                                                |
|-------------------------------------------------------|-----------------------------------------------------------|----|---------------------------------------------------|
| <img src="resources/java.png" alt="JAVA" width="100"> | <img src="resources/python.png" alt="Python" width="100"> | <img src="resources/javascript.png" alt="JS" width="100"> | <img src="resources/ts.png" alt="TS" width="100"> |

<br/>

## 6.2 Frontend
| React                                                   | ReactNative                                                |
|---------------------------------------------------------|------------------------------------------------------------|
| <img src="resources/react.png" alt="React" width="100"> | <img src="resources/rn.svg" alt="ReactNative" width="100"> |

<br/>

## 6.3 Backend
| Spring Boot                                                                 | Fast API                                                        | Kafka                                                           | Elasticsearch                                           |
|-----------------------------------------------------------------------------|-----------------------------------------------------------------|-----------------------------------------------------------------|---------------------------------------------------------|
| <img src='resources/springboot.svg' alt='Spring Cloud Gateway' width='100'> | <img src='resources/fastapi.svg' alt='Spring Boot' width='100'> | <img src='resources/kafka.png' alt='Eureka Server' width='100'> | <img src='resources/es.svg' alt='openVidu' width='100'> |

<br/>

## 6.4 Database
| MySQL                                                   | Redis                                                   |
|---------------------------------------------------------|---------------------------------------------------------|
| <img src='resources/mysql.png' alt='MySQL' width='100'> | <img src='resources/redis.svg' alt='Redis' width='100'> |

<br/>

## 6.5 Infrastructure & DevOps
| AWS EC2                                                 | GitLab                                                    | Jenkins                                                     |
|---------------------------------------------------------|-----------------------------------------------------------|-------------------------------------------------------------|
| <img src='resources/ec2.svg' alt='AWS EC2' width='100'> | <img src='resources/gitlab.png' alt='GitLab' width='100'> | <img src='resources/jenkins.png' alt='Jenkins' width='100'> |

<br/>


## 6.6 Monitoring & Metrics
| Prometheus                                                        | Grafana                                                     | Loki                                                  |
|-------------------------------------------------------------------|-------------------------------------------------------------|-------------------------------------------------------|
| <img src='resources/prometheus.png' alt='Prometheus' width='100'> | <img src='resources/grafana.png' alt='Grafana' width='100'> | <img src='resources/loki.png' alt='Loki' width='100'> |

<br/>

# 7. Development Workflow (개발 워크플로우)
## 브랜치 전략 (Branch Strategy)
우리의 브랜치 전략은 Git Flow를 기반으로 하며, 다음과 같은 브랜치를 사용합니다.

| 브랜치 유형 | 네이밍 패턴 | 역할 |
| --- | --- | --- |
| Main | `main` | 실제 배포되는 코드. 항상 안정 상태를 유지 |
| Develop | `develop` | 다음 배포를 위한 통합 브랜치. 기능 개발 기준 |
| Feature | `feature/<issue>-<name>` | 신규 기능 개발. 완료 시 `develop`으로 병합 |
| Release | `release/<version>` | 출시 준비 단계. 버전 업데이트, QA/테스트, 버그 수정 수행 |
| Hotfix | `hotfix/<version>` | 배포된 버전 긴급 수정. 완료 시 `main` & `develop` 병합 |
| Docs | `docs/<issue(optional)>-<name>` | 문서 작성 및 업데이트. 완료 시 `develop`으로 병합 |
| Support (선택) | `support/<version>` | 장기 지원 버전 유지보수 |

<br/>
<br/>
