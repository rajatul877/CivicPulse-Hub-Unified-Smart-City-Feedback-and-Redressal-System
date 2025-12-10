"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function useOfficerAuth() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [officerId, setOfficerId] = useState(null);
  const [department, setDepartment] = useState(null);
  const [token, setToken] = useState(null);

  useEffect(() => {
    try {
      const t = localStorage.getItem("token");
      const role = localStorage.getItem("role");
      const dep = localStorage.getItem("department");
      const oid = localStorage.getItem("officerId");

      if (!t || !role || !role.startsWith("OFFICER")) {
        router.push("/officer/login");
        return;
      }

      setToken(t);
      setOfficerId(oid ? Number(oid) : null);
      setDepartment(dep || null);
      setLoading(false);
    } catch (err) {
      router.push("/officer/login");
    }
  }, [router]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("department");
    localStorage.removeItem("officerId");
    router.push("/officer/login");
  };

  return { loading, officerId, department, token, logout };
}
