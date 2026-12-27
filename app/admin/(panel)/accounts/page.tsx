import { toggleAccount } from '../../actions'
import { AddAccountForm, OwnPasswordForm, ResetPasswordForm } from '@/components/forms'
import { requireUser, type User } from '@/lib/auth'
import { q } from '@/lib/db'

export default async function Accounts() {
  const me = await requireUser()
  const owner = me.role === 'owner'
  const users = owner ? await q<User>('select id, name, email, role, active from users order by id') : []
  return (
    <div className="wrap">
      <header className="head"><div><h1>{owner ? 'Accounts' : 'Your account'}</h1><p>{owner ? 'People who can sign in and change the site' : me.email}</p></div></header>
      {owner && (
        <>
          <section className="card"><h2>Who has access</h2>
            <div className="scroll"><table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th>Password</th></tr></thead>
              <tbody>{users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong>{u.id === me.id && ' (you)'}</td><td>{u.email}</td><td>{u.role === 'owner' ? 'Owner' : 'Editor'}</td>
                  <td>{u.id === me.id ? 'Active' : <form action={toggleAccount} className="row"><input type="hidden" name="id" value={u.id} /><span>{u.active ? 'Active' : 'Switched off'}</span><button className="btn quiet slim">{u.active ? 'Switch off' : 'Switch on'}</button></form>}</td>
                  <td>{u.id !== me.id && <details><summary>Set a new one</summary><ResetPasswordForm id={u.id} /></details>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </section>
          <section className="card"><h2>Add an account</h2><AddAccountForm /></section>
        </>
      )}
      <section className="card"><h2>Change your password</h2><OwnPasswordForm /></section>
    </div>
  )
}
