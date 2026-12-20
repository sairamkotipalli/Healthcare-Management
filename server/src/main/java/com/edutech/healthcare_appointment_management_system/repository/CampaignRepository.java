package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Campaign;

/** Database access for campaigns. */
@Repository
public interface CampaignRepository extends JpaRepository<Campaign, Long> {
}
