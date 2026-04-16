export interface UserDetailsResponseDto{
  id: number,
  email: string,
  firstName: string,
  lastName: string,
  fullName: string,
  status: string,
  emailVerified: boolean,
  createdAt: Date,
  updatedAt: Date,
}
