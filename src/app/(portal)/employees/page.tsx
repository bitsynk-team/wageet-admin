import { Suspense } from "react";
import { EmployeesPage } from "@/components/pages/employees";
export default function Page(){ return <Suspense fallback={null}><EmployeesPage/></Suspense> }
