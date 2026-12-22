'use client';

import RegisterFlow from './RegisterFlow';

// Deep link /register/donor: donor type preselected, flow starts at account details.
export default function DonorRegisterForm() {
  return <RegisterFlow initialType="donor" />;
}
