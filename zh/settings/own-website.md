---
description: 在你已有的网站上显示服务、价格、营业时间、门店和预约按钮。
---

# 自己的网站

<Devices />

已经有自己的网站？不用换。加几行代码，就能在上面显示你的服务、价格、营业时间、门店和礼品卡，并放上打开预约的按钮。在 Storelf 改了价格，你的网站会跟着变。

## 开始之前

- 店铺前台必须对所有人公开。你的网站显示的，就是前台上已经公开的内容。
- 你或帮你管理网站的人，要能在网站里添加 HTML。多数建站工具把它叫做**自定义 HTML**、**嵌入**或**代码**。
- 准备好店铺的[网址](/zh/settings/web-address)，用我们给的那个，例如 `my-store.stores.au`。

## 添加

1. 把这一行贴在页面最后，换成你自己的网址：

   ```html
   <script src="https://cdn.jsdelivr.net/gh/Storelf/storelf-js@1/dist/storelf.min.js" data-store="my-store.stores.au" defer></script>
   ```

2. 在要显示的位置写上其中一种：

| 显示什么 | 写什么 |
| --- | --- |
| 打开预约的按钮 | `<storelf-book>立即预约</storelf-book>` |
| 所有服务和价格 | `<storelf-price-list></storelf-price-list>` |
| 只显示一个分类 | `<storelf-price-list category="Massage"></storelf-price-list>` |
| 营业时间 | `<storelf-hours></storelf-hours>` |
| 所有门店的地址、电话和路线 | `<storelf-locations></storelf-locations>` |
| Google 地图，图钉在门店地址上 | `<storelf-map></storelf-map>` |
| 在线出售的礼品卡 | `<storelf-gift-cards></storelf-gift-cards>` |

字体和颜色跟随你的页面；页面的语言 Storelf 支持时，也会用同样的语言。

**例子。** 一个有预约按钮和价格表的页面：

```html
<h2>我们的服务</h2>
<storelf-price-list>价格请来电咨询：(02) 5550 1234</storelf-price-list>
<storelf-book>预约到店</storelf-book>

<script src="https://cdn.jsdelivr.net/gh/Storelf/storelf-js@1/dist/storelf.min.js" data-store="my-store.stores.au" defer></script>
```

写在里面的文字，会在店铺资料读取完成之前，或连不到店铺时显示。

## 某一项服务的按钮

打开你的预约页，选择这项服务。网址最后的数字，例如 `…/book?service=12`，就是要用的编号：

```html
<storelf-book service="12">预约按摩</storelf-book>
```

## 保留自己的设计

页面可以完全保持原样，只让文字跟着 Storelf 变，例如你自己价格表里的价格。做法在[开发者说明](https://github.com/Storelf/storelf-js#your-own-design)里，可以交给你的网页设计师。它是开源的，可以免费使用。

## 需要知道的

- **顾客在店铺前台预约和付款。** 按钮会打开前台，并选好服务。这样顾客的资料和银行卡更安全。
- **只显示公开的内容。** 不会显示顾客、员工和预约。
- **起价。** 在[服务](/zh/team/services)里勾选**这是起价**，就会显示成「$125 起」。

## 没有显示怎么办

- 检查 `data-store` 里的网址：不要写 `https://`，不要有空格。
- 用无痕窗口打开店铺网址。如果要输入密码，说明前台还没有公开。
- 有些建站工具会删掉普通文字块里的代码，请用它的自定义 HTML 块。
