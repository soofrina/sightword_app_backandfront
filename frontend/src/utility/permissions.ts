import { useRecoilValue } from "recoil";
import { userAtom } from "@recoil/user";

// The server checks every permission. These helpers only hide buttons that a
// signed-in user is not allowed to use.

export const useIsAdmin = (): boolean => {
  const user = useRecoilValue(userAtom);
  return user.roleNames.some((roleName) => roleName.role === "admin");
};

// The teacher record id (not the user id) of the signed-in user, if any
export const useTeacherId = (): string | undefined => {
  const user = useRecoilValue(userAtom);
  return user.roleNames.find((roleName) => roleName.role === "teacher")
    ?.role_id;
};
