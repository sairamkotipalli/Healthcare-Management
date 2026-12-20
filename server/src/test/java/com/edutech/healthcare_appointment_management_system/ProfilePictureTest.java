package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;

/** Profile pictures live in the database, so they are still there after the host restarts. */
class ProfilePictureTest extends ApiTest {

    private static final byte[] FIRST = {1, 2, 3}, SECOND = {4, 5, 6, 7};

    private MockHttpServletResponse upload(Person who, String filename, byte[] content) throws Exception {
        return mvc.perform(multipart("/api/profiles/image").file(new MockMultipartFile("file", filename, "image/jpeg", content))
                .header("Authorization", "Bearer " + who.token)).andReturn().getResponse();
    }

    private String path(Person who) throws Exception {
        return get("/api/profiles/my-profile", who).body.get("profileImageUrl").asText().replaceFirst("^https?://[^/]+", "");
    }

    private MockHttpServletResponse open(String path) throws Exception {
        return mvc.perform(request(HttpMethod.GET, path)).andReturn().getResponse();
    }

    @Test
    void anUploadedPictureCanBeOpenedWithoutSigningIn() throws Exception {
        Person patient = patient();
        assertEquals(200, upload(patient, "me.jpg", FIRST).getStatus());
        MockHttpServletResponse picture = open(path(patient));
        assertEquals(200, picture.getStatus());
        assertEquals("image/jpeg", picture.getContentType());
        assertArrayEquals(FIRST, picture.getContentAsByteArray());
    }

    @Test
    void aNewPictureReplacesTheOldOne() throws Exception {
        Person doctor = doctor();
        upload(doctor, "a.png", FIRST);
        String old = path(doctor);
        upload(doctor, "b.png", SECOND);
        assertArrayEquals(SECOND, open(path(doctor)).getContentAsByteArray());
        assertEquals(404, open(old).getStatus());
    }

    @Test
    void onlyPicturesAreAccepted() throws Exception {
        Person patient = patient();
        assertEquals(400, upload(patient, "page.html", FIRST).getStatus());
        assertEquals(400, upload(patient, "drawing.svg", FIRST).getStatus());
        assertEquals(400, upload(patient, "empty.jpg", new byte[0]).getStatus());
    }
}
